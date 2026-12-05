import {createHash,timingSafeEqual} from 'node:crypto';
import {NextRequest,NextResponse} from 'next/server';
import {dispatchNotificationEmails} from '@/lib/communications/dispatcher';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
export async function POST(request:NextRequest){
 const secret=process.env.NOTIFICATION_DISPATCH_SECRET||'',given=request.headers.get('authorization')||'';
 const hash=(s:string)=>createHash('sha256').update(s).digest();
 const headers={'Cache-Control':'no-store','X-Robots-Tag':'noindex','Referrer-Policy':'no-referrer'};
 if(secret.length<32||!timingSafeEqual(hash(given),hash(`Bearer ${secret}`)))return NextResponse.json({error:'unauthorized'},{status:401,headers});
 try{const result=await dispatchNotificationEmails();return NextResponse.json(result||{error:'delivery_disabled'},{status:result?200:503,headers});}catch{return NextResponse.json({error:'dispatch_unavailable'},{status:503,headers});}
}
