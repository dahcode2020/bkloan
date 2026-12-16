'use server';
import {createHash} from 'node:crypto';
import {revalidatePath} from 'next/cache';
import {requireClient,createClientAuthClient} from '@/lib/client/auth';
import {createPlatformService} from '@/lib/platform-admin/bridge';
import {communicationsStatus,getDocumentConfig,getMailConfig} from '@/lib/communications/config';
import {validateDocument,MAX_DOCUMENT_BYTES} from '@/lib/communications/documents';
import {sendResend} from '@/lib/communications/transport';
import {UUID} from '@/lib/group-finance/model';
export interface DocumentState{error?:string;success?:string;}
export async function emailClientDocument(_state:DocumentState,form:FormData):Promise<DocumentState>{
 const user=await requireClient();
 const config=getMailConfig(),documents=getDocumentConfig(),service=createPlatformService();
 if(process.env.CLIENT_PORTAL_ENABLED!=='true'||!communicationsStatus().documents_ready||!config||!documents||!service)return {error:'Transmission de documents désactivée : email, destinataire et scanner doivent être configurés.'};
 const file=form.get('document'),id=String(form.get('request_id')||'');
 if(!UUID.test(id)||!(file instanceof File)||file.size>MAX_DOCUMENT_BYTES||form.get('consent')!=='on')return {error:'Choisissez un document de 3 Mo maximum et confirmez la transmission par email.'};
 const bytes=new Uint8Array(await file.arrayBuffer()),invalid=await validateDocument(file.name,file.type,bytes);if(invalid)return {error:invalid};
 const auth=await createClientAuthClient();if(!auth)return {error:'Identité indisponible.'};
 const hash=createHash('sha256').update(bytes).digest('hex');
 const prepared=await auth.rpc('client_document_prepare',{p_id:id,p_name:file.name,p_sha256:hash,p_mime:file.type,p_size:bytes.length});
 if(prepared.error)return {error:'Transmission non autorisée, limite atteinte ou référence incompatible. Vérifiez profil, second facteur et historique avant de réessayer.'};
 if(!prepared.data?.allowed)return prepared.data?.status==='accepted'?{success:'Ce document a déjà été accepté par le service email. Aucun nouvel envoi demandé.'}:{error:'Une transmission de cette référence est déjà en cours. Vérifiez son statut avant de réessayer.'};
 const lease=prepared.data.lease;
 const finish=async(status:string,providerId:string|null=null)=>{const{error}=await service.rpc('client_document_finish',{p_id:id,p_lease:lease,p_status:status,p_provider_id:providerId});revalidatePath('/admin','layout');revalidatePath('/espace-client/compte','layout');return !error;};
 try{
  const scan=await fetch(documents.scannerUrl,{method:'POST',redirect:'error',headers:{Authorization:`Bearer ${documents.scannerToken}`,'Content-Type':'application/octet-stream','X-Content-SHA256':hash},body:bytes,cache:'no-store',signal:AbortSignal.timeout(15000)});
  if(!scan.ok){await finish('failed');return {error:'Le contrôle de sécurité est indisponible. Aucun email de document n’a été demandé.'};}
  const verdict=await scan.json();if(verdict.clean!==true||verdict.sha256!==hash){await finish('rejected');return {error:'Le contrôle de sécurité n’a pas autorisé ce fichier. Aucun email de document n’a été demandé.'};}
 }catch{await finish('failed');return {error:'Le scanner n’a pas répondu. Aucun email de document n’a été demandé.'};}
 const result=await sendResend(config,{to:documents.recipient,subject:'HelvetiaFlow — document client privé',text:`Un client authentifié a transmis volontairement un document pour traitement privé.\nIdentité technique : ${user.id}\nRéférence de transmission : ${id}\nNom : ${file.name}\n\nLe fichier a été contrôlé par le scanner configuré. Aucun fichier n’est conservé dans la plateforme. Traitez cet email et sa pièce jointe selon les règles de confidentialité de votre organisation.`,attachments:[{filename:file.name,content:Buffer.from(bytes).toString('base64')}]},`document-${id}`);
 const recorded=await finish(result.status==='accepted'?'accepted':result.status==='uncertain'||result.retry?'uncertain':'failed',result.status==='accepted'?result.id:null);
 if(!recorded)return {error:'Résultat d’envoi non enregistré. Vérifiez le suivi et le service email avant tout nouvel essai.'};
 return result.status==='accepted'?{success:'L’email du document a été accepté par Resend. Cela ne garantit ni livraison ni lecture. Seul le nom et le suivi technique sont conservés, pas le fichier.'}:{error:'La transmission n’est pas confirmée. Vérifiez le suivi avant de réessayer avec la même référence et le même fichier.'};
}
