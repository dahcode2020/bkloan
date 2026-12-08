import { NextResponse, type NextRequest } from 'next/server';
import { createClientAuthClient } from '@/lib/client/auth';
import { getClientAuthConfig } from '@/lib/client/auth-config';
import { isConfirmedClient } from '@/lib/client/security';
export async function GET(request: NextRequest) {
  const config = getClientAuthConfig();
  if (!config) return new NextResponse('Service indisponible', { status: 503, headers: { 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' } });
  const client = await createClientAuthClient();
  const code = request.nextUrl.searchParams.get('code');
  const invitation=request.nextUrl.searchParams.get('type')==='invite';
  const tokenHash=request.nextUrl.searchParams.get('token_hash');
  let accepted = false;
  if(invitation&&tokenHash&&tokenHash.length<4096&&config&&client){
    try{const {data,error}=await client.auth.verifyOtp({token_hash:tokenHash,type:'invite'});accepted=!error&&isConfirmedClient(data.user);if(!accepted&&data.session)await client.auth.signOut({scope:'local'});}catch{/* No token or provider diagnostics in responses/logs. */}
  }
  if (!invitation && code && code.length < 4096 && config && client) {
    try {
      const { data, error } = await client.auth.exchangeCodeForSession(code);
      accepted = !error && isConfirmedClient(data.user);
      if (!accepted && data.session) await client.auth.signOut({ scope: 'local' });
    } catch { /* Never echo codes or provider errors. */ }
  }
  const target = !accepted ? '/espace-client?confirmation=invalid#connexion' : (invitation || request.nextUrl.searchParams.get('flow') === 'recovery') ? '/espace-client/reinitialisation' : '/espace-client/compte';
  return NextResponse.redirect(new URL(target, config.siteUrl), { headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}
