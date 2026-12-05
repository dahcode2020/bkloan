import {NextResponse} from 'next/server';
import {getClientIdentity,createClientAuthClient} from '@/lib/client/auth';
export const runtime='nodejs';export const dynamic='force-dynamic';
export async function GET(){
 const headers={'Cache-Control':'private, no-store, max-age=0','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'",'X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer'};
 if(process.env.CLIENT_PORTAL_ENABLED!=='true'||!await getClientIdentity())return new NextResponse(null,{status:401,headers});
 try{const client=await createClientAuthClient(),r=await client?.rpc('client_photo_get');if(r?.error||!r?.data?.webp||typeof r.data.webp!=='string'||r.data.webp.length>180000)return new NextResponse(null,{status:404,headers});const bytes=Buffer.from(r.data.webp,'base64');return new NextResponse(bytes,{headers:{...headers,'Content-Type':'image/webp'}});}catch{return new NextResponse(null,{status:503,headers});}
}
