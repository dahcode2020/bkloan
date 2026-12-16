'use server';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import { getClientAuthConfig } from '@/lib/client/auth-config';
import { normalizeEmail } from '@/lib/admin/security';
import { signOutClient } from '@/lib/client/actions';
import type { PortalActionState } from './actions';
export async function signOutAllClient(_state:PortalActionState):Promise<PortalActionState>{
 await requireClient();const client=await createClientAuthClient();
 try{const result=await client!.auth.signOut({scope:'global'});if(result.error)return {error:'Impossible de révoquer les sessions. Réessayez plus tard.'};}
 catch{return {error:'Service indisponible. Aucune révocation confirmée.'};}
 await signOutClient();
 return {};
}
export async function changeClientEmail(_state:PortalActionState,form:FormData):Promise<PortalActionState>{
 const user=await requireClient();const email=normalizeEmail(String(form.get('email')||''));const password=String(form.get('current_password')||'');
 if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>254||!password||password.length>1024)return {error:'Indiquez votre nouvel email et votre mot de passe actuel.'};
 const client=await createClientAuthClient();const config=getClientAuthConfig();if(!client||!config)return {error:'Service indisponible.'};
 try{
  const {data:assurance,error}=await client.auth.mfa.getAuthenticatorAssuranceLevel();
  if(error||assurance?.currentLevel!=='aal2')return {error:'Validez votre second facteur avant de modifier votre adresse email.'};
  const captchaToken=String(form.get('captchaToken')||'');
  // Reauthenticate without replacing the current aal2 session/cookies.
  const {createClient}=await import('@supabase/supabase-js');
  const verifier=createClient(config.url,config.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}});
  const {data:checked,error:failed}=await verifier.auth.signInWithPassword({email:user.email,password,options:{captchaToken:captchaToken||undefined}});
  if(failed||checked.user?.id!==user.id)return {error:'Vérification impossible. Vérifiez votre mot de passe et le CAPTCHA.'};
  if(checked.session)await verifier.auth.signOut({scope:'local'});
  const {error:failure}=await client.auth.updateUser({email},{emailRedirectTo:`${config.siteUrl}/espace-client/auth/retour`});
  if(failure)return {error:'Modification impossible. Vérifiez les paramètres de confirmation de l’identité.'};
  return {success:'Demande transmise au service d’identité. Confirmez les liens reçus ; votre adresse actuelle reste affichée tant que le changement n’est pas confirmé.'};
 }catch{return {error:'Le service d’identité est indisponible.'};}
}
