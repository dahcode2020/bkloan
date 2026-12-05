'use server';
import { revalidatePath } from 'next/cache';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import { validatePortalCommand } from './model';
export interface PortalActionState {error?:string;success?:string;}
export async function submitPortalRequest(_state:PortalActionState,form:FormData):Promise<PortalActionState>{
  await requireClient();
  if(process.env.CLIENT_PORTAL_ENABLED!=='true')return {error:'Le portail de gestion n’est pas raccordé.'};
  const input=validatePortalCommand(form);
  if(!input)return {error:'Vérifiez les champs et la confirmation. Le montant doit être positif, avec deux décimales maximum.'};
  const errors:Record<string,string>={portal_mfa_required:'Validez votre second facteur dans Sécurité avant de continuer.',portal_kyc_required:'Le contrôle de votre identité est requis pour cette demande.',portal_blocked:'Votre profil est bloqué. Contactez l’assistance pour la réactivation.',portal_account_invalid:'Compte ou destination incompatible, indisponible ou non autorisé.',portal_insufficient_balance:'Solde disponible insuffisant après prise en compte des demandes en attente.',portal_not_pending:'Cette demande n’est plus annulable.',portal_account_not_empty:'La clôture nécessite un solde nul et aucune demande en attente.',portal_duplicate:'Une demande similaire est déjà en attente.',portal_idempotency_conflict:'Cette référence a déjà été utilisée. Actualisez le suivi avant de recommencer.',portal_unlinked:'Votre identité n’est pas encore rattachée à un profil de gestion.',portal_rate_limit:'Trop de demandes récentes. Réessayez plus tard.'};
  try{
    const client=await createClientAuthClient();if(!client)return {error:'Service indisponible.'};
    const version=await client.rpc('client_portal_capabilities');if(version.error||version.data?.schema_version!==7)return {error:'Le registre client doit être migré en version 7 avant ces opérations. Aucune nouvelle écriture n’a été demandée.'};
    const {error}=await client.rpc('client_portal_command',{p_command:input.command,p_data:input.data,p_request_id:input.requestId});
    if(error){const code=Object.keys(errors).find(k=>error.message.includes(k));return {error:code?errors[code]:'Demande refusée ou service indisponible. Vérifiez le suivi avant de réessayer.'};}
  }catch{return {error:'Confirmation indisponible. Vérifiez le suivi avant de réessayer avec la même référence.'};}
  revalidatePath('/espace-client/compte','layout');
  return {success:input.command==='withdrawal'?'Demande de retrait vers un compte bancaire externe enregistrée. Montant réservé dans le registre en attente de traitement ; aucun virement bancaire exécuté par la plateforme.':input.command==='transfer'?'Opération interne comptabilisée immédiatement. Consultez l’historique. Aucun paiement bancaire externe exécuté.':input.command==='deposit'?'Dépôt enregistré en attente de décision. Crédit depuis la trésorerie uniquement après approbation.':'Action enregistrée dans votre espace. Consultez le suivi ou la rubrique concernée.'};
}
