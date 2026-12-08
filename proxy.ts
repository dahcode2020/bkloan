import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { adminCookieOptions, adminCookieWriteOptions, getAdminAuthConfig } from '@/lib/admin/auth-config';
import { frameAncestors } from '@/lib/security/frame-policy';
import { clientCookieOptions, clientCookieWriteOptions, getClientAuthConfig } from '@/lib/client/auth-config';

/** Refresh only the matching identity tenant’s cookies. Page/data/action guards perform authorization independently. */
export async function proxy(request: NextRequest) {
  const demoPortal = request.nextUrl.pathname === '/demo-admin' || request.nextUrl.pathname.startsWith('/demo-admin/');
  const clientDemo = request.nextUrl.pathname === '/espace-client/demo' || request.nextUrl.pathname.startsWith('/espace-client/demo/');
  const clientPortal = request.nextUrl.pathname.startsWith('/espace-client');
  const adminConfig = clientPortal || demoPortal ? null : getAdminAuthConfig();
  const clientConfig = clientPortal && !clientDemo ? getClientAuthConfig() : null;
  const config = adminConfig || clientConfig;
  const cookieOptions = adminConfig ? adminCookieOptions(adminConfig) : clientConfig ? clientCookieOptions(clientConfig) : undefined;
  const response = NextResponse.next();
  response.headers.set('Cache-Control', 'private, no-store, max-age=0');
  response.headers.set('X-Robots-Tag', 'noindex, nofollow, noarchive');
  response.headers.set('Referrer-Policy', 'no-referrer');
  const publicLanding = request.nextUrl.pathname === '/espace-client' || demoPortal || clientDemo;
  if (!publicLanding) response.headers.set('X-Frame-Options', 'DENY');
  response.headers.set('Content-Security-Policy', `${frameAncestors(publicLanding, process.env.NODE_ENV === 'development')}; form-action 'self'; base-uri 'self'; object-src 'none'`);
  if (!config) return response;
  const client = createServerClient(config.url, config.key, {
    global: { fetch: (input, init) => fetch(input, { ...init, cache: 'no-store' }) },
    cookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: items => {
        for (const { name, value, options } of items) {
          request.cookies.set(name, value);
          response.cookies.set(name, value, adminConfig ? adminCookieWriteOptions(adminConfig, options) : clientCookieWriteOptions(clientConfig!, options));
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
  for (const name of ['Cache-Control', 'X-Robots-Tag', 'Referrer-Policy', 'X-Frame-Options', 'Content-Security-Policy']) { const value = response.headers.get(name); if (value) next.headers.set(name, value); }
  return next;
}
export const config = { matcher: ['/admin/:path*', '/espace-client/:path*', '/demo-admin/:path*'] };
