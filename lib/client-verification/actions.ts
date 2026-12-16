'use server';
import {createHash} from 'node:crypto';
import {revalidatePath} from 'next/cache';
import {requireClient,createClientAuthClient} from '@/lib/client/auth';
import {createPlatformService} from '@/lib/platform-admin/bridge';
import {verificationStatus,getMailConfig,getDocumentConfig} from '@/lib/communications/config';
import {validateDocument} from '@/lib/communications/documents';
import {sendResend} from '@/lib/communications/transport';
import {UUID} from '@/lib/group-finance/model';
import {KYC_DOCUMENTS,MAX_KYC_TOTAL_BYTES} from './model';
import {MAX_PHOTO_BYTES,normalizePhoto} from './photo';
export interface VerificationState{error?:string;success?:string;}
function refresh(){revalidatePath('/admin','layout');revalidatePath('/espace-client/compte','layout');}
export async function submitClientKyc(_state:VerificationState,form:FormData):Promise<VerificationState>{
 const user=await requireClient(),config=getMailConfig(),documents=getDocumentConfig(),service=createPlatformService();
 if(process.env.CLIENT_PORTAL_ENABLED!=='true'||!verificationStatus().kyc_ready||!config||!documents||!service)return {error:'Transmission KYC non activée : destinataire privé, scanner et Resend doivent être configurés.'};
 const id=String(form.get('request_id')||'');if(!UUID.test(id)||form.get('consent')!=='on')return {error:'Confirmez la transmission des trois pièces obligatoires.'};
 const files: {kind:string;name:string;sha256:string;mime:string;size:string;bytes:Uint8Array}[]=[];
 let total=0;for(const[kind,label]of KYC_DOCUMENTS){const f=form.get(kind);if(!(f instanceof File)||!f.size||f.size>MAX_KYC_TOTAL_BYTES)return {error:`${label} : choisissez un fichier PDF, PNG ou JPEG. Maximum 3 Mo pour tout le dossier.`};total+=f.size;if(total>MAX_KYC_TOTAL_BYTES)return {error:'Les trois pièces doivent peser au maximum 3 Mo au total.'};const bytes=new Uint8Array(await f.arrayBuffer()),invalid=await validateDocument(f.name,f.type,bytes);if(invalid)return {error:`${label} : ${invalid}`};files.push({kind,name:f.name,sha256:createHash('sha256').update(bytes).digest('hex'),mime:f.type,size:String(f.size),bytes});}
 if(new Set(files.map(f=>f.sha256)).size!==3)return {error:'Les trois rubriques doivent contenir des documents distincts.'};
 try{
  const auth=await createClientAuthClient();if(!auth)return {error:'Identité indisponible.'};
  const prepared=await auth.rpc('client_kyc_prepare',{p_id:id,p_files:files.map(({bytes,...meta})=>meta)});
  if(prepared.error)return {error:'Dossier refusé : vérifiez le second facteur, le statut du profil, le dossier déjà en cours et les limites. En cas d’incertitude, contrôlez le suivi avant de réessayer.'};
  if(!prepared.data?.allowed)return ['pending_review','approved','rejected'].includes(prepared.data?.status)?{success:'Ce dossier a déjà été transmis. Consultez son statut ; aucun email supplémentaire demandé.'}:{error:'Cette transmission est déjà en cours ou remplacée. Vérifiez le suivi avant de réessayer.'};
  const finish=async(status:string,providerId:string|null=null)=>{const r=await service.rpc('client_kyc_finish',{p_id:id,p_lease:prepared.data.lease,p_status:status,p_provider_id:providerId});refresh();return !r.error;};
  const scans=await Promise.all(files.map(async f=>{try{const response=await fetch(documents.scannerUrl,{method:'POST',redirect:'error',headers:{Authorization:`Bearer ${documents.scannerToken}`,'Content-Type':'application/octet-stream','X-Content-SHA256':f.sha256},body:new Uint8Array(f.bytes).buffer,cache:'no-store',signal:AbortSignal.timeout(15000)});if(!response.ok)return false;const v=await response.json();return v.clean===true&&v.sha256===f.sha256;}catch{return false;}}));
  if(!scans.every(Boolean)){await finish('failed');return {error:'Le contrôle de sécurité n’a pas autorisé toutes les pièces ou n’a pas répondu. Aucun email de dossier demandé ; le compte reste en attente.'};}
  const result=await sendResend(config,{to:documents.recipient,subject:'HelvetiaFlow — dossier privé à vérifier (3 pièces)',text:`Un client authentifié a transmis volontairement les trois pièces de son dossier de contrôle interne.\nClient : ${user.id}\nDossier : ${id}\n\nPièces : pièce d’identité, lettre d’acceptation de crédit, contrat de prêt d’une structure partenaire. Les documents ne sont pas authentifiés par le logiciel et aucun partenariat n’est certifié. Vérifiez leur réception, leur authenticité, leur nécessité et leur cohérence avec le client avant toute décision dans Administration > Clients. Aucun compte n’est activé automatiquement. Les pièces ne sont pas archivées par la plateforme ; appliquez une conservation privée appropriée dans la messagerie.`,attachments:files.map(f=>({filename:`${f.kind}-${f.name}`,content:Buffer.from(f.bytes).toString('base64')}))},`kyc-${id}`);
  if(!await finish(result.status==='accepted'?'accepted':result.status==='uncertain'||result.retry?'uncertain':'failed',result.status==='accepted'?result.id:null))return {error:'Résultat non enregistré. Vérifiez le dossier et le prestataire avant tout nouvel envoi.'};
  return result.status==='accepted'?{success:'L’email contenant les trois pièces a été accepté par Resend. Votre dossier est en attente de validation KYC manuelle ; le compte n’est pas activé automatiquement. Livraison et lecture restent à vérifier.'}:{error:'Transmission non confirmée. Vérifiez le suivi et la boîte privée avant de réessayer avec la même référence et les mêmes fichiers.'};
 }catch{refresh();return {error:'Confirmation indisponible. Vérifiez le suivi avant de réessayer ; conservez la même référence et les mêmes pièces.'};}
}
export async function uploadClientPhoto(_state:VerificationState,form:FormData):Promise<VerificationState>{
 await requireClient();
 if(process.env.CLIENT_PORTAL_ENABLED!=='true'||!verificationStatus().photo_ready)return {error:'Ajout de photo non activé.'};
 const file=form.get('photo');if(!(file instanceof File)||!file.size||file.size>MAX_PHOTO_BYTES)return {error:'Choisissez une photo JPEG ou PNG de 2 Mo maximum.'};
 try{const auth=await createClientAuthClient(),service=createPlatformService();if(!auth||!service)return {error:'Service privé indisponible.'};const prepared=await auth.rpc('client_photo_prepare');if(prepared.error||!UUID.test(prepared.data||''))return {error:'Photo non autorisée. Confirmez votre second facteur, vérifiez votre profil et la limite de dix essais par heure.'};const webp=await normalizePhoto(new Uint8Array(await file.arrayBuffer()),file.type);const result=await service.rpc('client_photo_finish',{p_token:prepared.data,p_webp:webp.toString('base64')});if(result.error)return {error:'Photo non enregistrée. Vérifiez le profil et réessayez.'};refresh();return {success:'Photo de profil enregistrée en version réduite, sans métadonnées de l’image originale.'};}catch{return {error:'Photo illisible ou non autorisée. Utilisez une image JPEG/PNG statique entre 32 pixels et 12 millions de pixels, de 2 Mo maximum.'};}
}
export async function removeClientPhoto(_state:VerificationState):Promise<VerificationState>{
 await requireClient();if(process.env.CLIENT_PORTAL_ENABLED!=='true')return {error:'Portail non activé.'};try{const auth=await createClientAuthClient();const r=await auth?.rpc('client_photo_delete');if(!r||r.error)return {error:'Suppression non confirmée. Validez votre second facteur et réessayez.'};refresh();return {success:'Photo retirée du profil courant. Les sauvegardes suivent leur propre conservation.'};}catch{return {error:'Suppression indisponible.'};}
}
