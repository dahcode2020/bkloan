'use server';
import {revalidatePath} from 'next/cache';
import {randomUUID} from 'node:crypto';
import {requireClient,createClientAuthClient} from '@/lib/client/auth';
import {requirePlatformContext} from '@/lib/platform-admin/bridge';
import {getTrackingSecret,trackingReady} from './config';
import {codeContext,generateTrackingCode,hashTrackingCode,sealTrackingCode,openTrackingCode} from './crypto';
import type {TrackingDetail,ClientTrackingDetail} from './model';
import {UUID} from '@/lib/group-finance/model';
import {getMailConfig,mailEnabled} from '@/lib/communications/config';
import {sendResend} from '@/lib/communications/transport';
export interface TrackingActionState{error?:string;success?:string;}
export interface TrackingRead{data?:ClientTrackingDetail;error?:string;}
function refresh(){revalidatePath('/admin','layout');revalidatePath('/espace-client/compte','layout');}
function ready(){return process.env.CLIENT_PORTAL_ENABLED==='true'&&trackingReady();}
export async function readWithdrawalTracking(requestId:string):Promise<TrackingRead>{
 await requireClient();if(!ready()||!UUID.test(requestId))return {error:'Suivi privé non disponible.'};
 try{const auth=await createClientAuthClient();const r=await auth?.rpc('client_withdrawal_tracking',{p_request:requestId});if(!r||r.error||!r.data||!Array.isArray(r.data.messages)||typeof r.data.reason!=='string'||typeof r.data.notice!=='string')return {error:'Suivi indisponible. Vérifiez votre session ou actualisez.'};
  const{sealed_code,...detail}=r.data;let private_code:string|undefined;
  if(typeof sealed_code==='string'&&detail.code?.id){try{private_code=openTrackingCode(getTrackingSecret()!,codeContext(requestId,0,detail.code.id),sealed_code);}catch{/* Secret rotation or invalid envelope: request a new code; never show ciphertext. */}}
  return {data:{...detail,private_code} as ClientTrackingDetail};
 }catch{return {error:'Le suivi n’a pas pu être actualisé.'};}
}
export async function readAdminWithdrawalTracking(requestId:string):Promise<{data?:TrackingDetail;error?:string}>{
 const ctx=await requirePlatformContext();if(ctx.state!=='ready'||!trackingReady()||!UUID.test(requestId))return {error:'Suivi privé indisponible ou non autorisé.'};
 try{const{data,error}=await ctx.service.rpc('client_admin_withdrawal_tracking',{p_actor:ctx.actor.id,p_request:requestId});return error?{error:'Lecture du suivi non confirmée.'}:{data:data as TrackingDetail};}catch{return {error:'Suivi indisponible.'};}
}
export async function validateWithdrawalCode(_state:TrackingActionState,form:FormData):Promise<TrackingActionState>{
 await requireClient();const id=String(form.get('id')||''),otp=String(form.get('code_id')||''),code=String(form.get('code')||'').trim();
 if(!ready()||!UUID.test(id)||!UUID.test(otp)||!/^\d{6}$/.test(code))return {error:'Indiquez le code de confirmation à six chiffres de ce dossier.'};
 try{const auth=await createClientAuthClient();if(!auth)return {error:'Identité indisponible.'};const detail=await auth.rpc('client_withdrawal_tracking',{p_request:id});if(detail.error||detail.data?.code?.id!==otp)return {error:'Ce code n’est plus celui du dossier. Actualisez le suivi.'};
  const hash=hashTrackingCode(getTrackingSecret()!,codeContext(id,0,otp),code);
  const result=await auth.rpc('client_withdrawal_code_validate',{p_request:id,p_code_id:otp,p_hash:hash});
  if(result.error)return {error:'Validation non autorisée. Vérifiez profil, compte, second facteur et état de la demande.'};
  if(!result.data?.ok)return {error:result.data?.code==='incorrect'?`Code incorrect. ${result.data.attempts_left} essai(s) restant(s).`:'Code invalide, remplacé, déjà utilisé ou non confirmé. Demandez un nouveau code à l’équipe.'};
  refresh();return {success:result.data.percent===100?'Suivi administratif terminé à 100 %. Aucun paiement ni réception de fonds confirmé par ce code.':'Code confirmé : le suivi du dossier a été actualisé.'};
 }catch{return {error:'Confirmation indisponible. Actualisez le suivi avant de réessayer.'};}
}
export async function sendWithdrawalMessage(_state:TrackingActionState,form:FormData):Promise<TrackingActionState>{
 await requireClient();const id=String(form.get('id')||''),key=String(form.get('message_id')||''),body=String(form.get('body')||'').trim();
 if(!ready()||!UUID.test(id)||!UUID.test(key)||body.length<3||body.length>2000)return {error:'Renseignez un message de 3 à 2 000 caractères.'};
 try{const auth=await createClientAuthClient(),r=await auth?.rpc('client_withdrawal_message',{p_request:id,p_id:key,p_body:body});if(!r||r.error)return {error:'Message non confirmé. Vérifiez votre session, le statut du dossier et la limite de messages.'};refresh();return {success:'Message enregistré dans la discussion privée du retrait.'};}catch{return {error:'Envoi non confirmé. Conservez la même référence et vérifiez la discussion.'};}
}
export async function issueWithdrawalCode(_state:TrackingActionState,form:FormData):Promise<TrackingActionState>{
 const ctx=await requirePlatformContext(),id=String(form.get('id')||''),channel=String(form.get('channel')||'');
 if(ctx.state!=='ready'||!ready()||!UUID.test(id)||!['platform','email'].includes(channel))return {error:'Émission de code non autorisée ou non configurée.'};
 const mail=getMailConfig();if(channel==='email'&&(!mail||!mailEnabled()))return {error:'Canal email désactivé ou configuration Resend incomplète. Aucun code précédent remplacé.'};
 try{const d=await ctx.service.rpc('client_admin_withdrawal_tracking',{p_actor:ctx.actor.id,p_request:id});if(d.error||!d.data||d.data.completed_at)return {error:'Le suivi n’est pas en cours ou a changé. Actualisez.'};
  // The cryptographic context uses no client-visible step ordinal. SQL still binds codes to the active step.
  const key=randomUUID(),step=d.data.current_step,context=codeContext(id,0,key),code=generateTrackingCode(),secret=getTrackingSecret()!;
  const issued=await ctx.service.rpc('client_withdrawal_code_issue',{p_actor:ctx.actor.id,p_request:id,p_id:key,p_step:step,p_channel:channel,p_hash:hashTrackingCode(secret,context,code),p_sealed:channel==='platform'?sealTrackingCode(secret,context,code):null});
  if(issued.error)return {error:'Code non émis : étape modifiée, demande fermée ou limite atteinte (une émission par minute et par étape, vingt par heure et par retrait).'};
  if(channel==='platform'){refresh();return {success:'Code disponible dans le suivi et la discussion privée du client sans date d’expiration. Aucun code affiché à l’admin.'};}
  const result=await sendResend(mail!,{to:issued.data.recipient,subject:'HelvetiaFlow — code de confirmation administrative',text:`Votre code de confirmation est : ${code}\n\nDossier de retrait : ${id}\nValidité : sans date d’expiration, cinq essais maximum. Seul le dernier code émis est valable.\n\nSaisissez-le uniquement dans votre espace privé : ${mail!.siteUrl}/espace-client/compte/retraits\n\nCe code permet de confirmer le suivi interne, pas un paiement bancaire. Aucun paiement ne doit être demandé pour obtenir ou utiliser ce code. Ne communiquez jamais votre mot de passe ou votre code TOTP à un tiers.`},`withdrawal-code-${key}`);
  const finished=await ctx.service.rpc('client_withdrawal_code_finish',{p_id:key,p_status:result.status==='accepted'?'accepted':result.status==='uncertain'||result.retry?'uncertain':'failed',p_provider_id:result.status==='accepted'?result.id:null});refresh();
  if(finished.error)return {error:'Résultat email non enregistré. Vérifiez le suivi et le prestataire avant une nouvelle émission ; aucun paiement n’est confirmé.'};
  return result.status==='accepted'?{success:'Email du code accepté par Resend, sans garantie de livraison. Sans date d’expiration ; tout nouveau code remplace le précédent.'}:{error:'Envoi du code non confirmé. Le code est inutilisable ; vérifiez le prestataire puis émettez explicitement un nouveau code après le délai de sécurité.'};
 }catch{refresh();return {error:'Confirmation d’émission indisponible. Consultez le suivi avant de demander un nouveau code.'};}
}
