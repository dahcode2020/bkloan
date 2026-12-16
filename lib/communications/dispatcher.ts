import 'server-only';
import {createPlatformService} from '@/lib/platform-admin/bridge';
import {getMailConfig,mailEnabled} from './config';
import {sendResend,validEmail} from './transport';
import {notificationLabel} from './model';
export async function dispatchNotificationEmails(){
 if(!mailEnabled())return null;
 const config=getMailConfig();if(!config)return null;
 const service=createPlatformService();if(!service)return null;
 const {data,error}=await service.rpc('client_email_claim',{p_limit:5});if(error||!Array.isArray(data))throw new Error('queue_unavailable');
 const counts={accepted:0,failed:0,uncertain:0};
 for(const row of data){
  if(typeof row.id!=='string'||typeof row.lease!=='string'||typeof row.recipient!=='string'||!validEmail(row.recipient))throw new Error('invalid_queue_item');
  // No loan amounts, notice text, document names, PANs or sensitive profile fields in email.
  const result=await sendResend(config,{to:row.recipient,subject:`HelvetiaFlow — ${notificationLabel(row.event)}`,text:`Une mise à jour de type « ${notificationLabel(row.event)} » est disponible dans votre espace privé HelvetiaFlow.\n\nConnectez-vous pour la consulter : ${config.siteUrl}/espace-client/compte/messages\n\nNe répondez jamais avec un mot de passe, un code d’authentification ou des coordonnées complètes de carte. Cet email ne constitue ni une offre contractuelle, ni une preuve de fonds ou de paiement bancaire.`},`notification-${row.id}`);
  const {error:finish}=await service.rpc('client_email_finish',{p_id:row.id,p_lease:row.lease,p_status:result.status==='accepted'?'accepted':result.retry?'retry':'failed',p_provider_id:result.status==='accepted'?result.id:null,p_error:result.status==='accepted'?null:result.code});if(finish)throw new Error('receipt_not_recorded');
  counts[result.status==='accepted'?'accepted':result.status==='uncertain'?'uncertain':'failed']++;
 }
 return counts;
}
