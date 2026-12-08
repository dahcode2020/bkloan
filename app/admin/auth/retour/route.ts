import { NextResponse, type NextRequest } from 'next/server';
import { createAdminAuthClient } from '@/lib/admin/auth';
import { getAdminAuthConfig } from '@/lib/admin/auth-config';
import { isAllowedAdmin } from '@/lib/admin/security';

export async function GET(request: NextRequest) {
  const config = getAdminAuthConfig();
  if (!config) return new NextResponse('Service indisponible', { status: 503, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  const code = request.nextUrl.searchParams.get('code');
  const client = await createAdminAuthClient();
  let accepted = false;
  if (code && code.length < 4096 && client && config) {
    try {
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      accepted = !error && isAllowedAdmin(data.user, config.allowedEmails);
      if (!accepted && data.session) await client.auth.signOut({ scope: 'local' });
    } catch { /* Fail closed: never echo the token or provider error. */ }
  }
  const target = accepted ? '/admin/reinitialisation' : '/admin/connexion?recovery=invalid';
  // No user-controlled next URL / open redirect.
  return NextResponse.redirect(new URL(target, config.siteUrl), { headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
