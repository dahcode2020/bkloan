'use server';
import { revalidatePath } from 'next/cache';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
import { validateClientCard, validateFictionalCard } from './cards';
export interface CardActionState { error?: string; success?: string; }
export async function associateClientCard(_state: CardActionState, form: FormData): Promise<CardActionState> {
  await requireClient();
  if (process.env.CLIENT_PORTAL_ENABLED !== 'true') return { error: 'Le portail de gestion n’est pas raccordé.' };
  const input = validateClientCard(form);
  if (!input) return { error: 'Vérifiez l’émetteur, les quatre derniers chiffres, la date d’expiration et la devise. Ne saisissez aucun numéro complet ni code secret.' };
  try {
    const client = await createClientAuthClient();
    if (!client) return { error: 'Service indisponible.' };
    const capability = await client.rpc('client_portal_capabilities');
    if (capability.error || capability.data?.schema_version !== 9 || capability.data?.self_card_association !== true) return { error: 'L’association personnelle de cartes nécessite la migration CLIENT 011. Aucune carte n’a été enregistrée.' };
    const { error } = await client.rpc('client_card_associate', { p_data: input.data, p_request_id: input.requestId });
    if (error) {
      const errors: Record<string, string> = {
        portal_mfa_required: 'Validez votre second facteur dans Sécurité avant de continuer.',
        portal_blocked: 'Votre profil est restreint. Contactez l’assistance avant d’associer une carte.',
        portal_kyc_required: 'Le contrôle de votre identité est requis pour cette demande.',
        portal_card_expiry: 'Cette carte est expirée ou sa date d’expiration est invalide.',
        portal_card_duplicate: 'Cette référence de carte est déjà associée à votre espace.',
        portal_card_limit: 'La limite de dix références de carte est atteinte. Contactez l’assistance.',
        portal_rate_limit: 'Trop de demandes récentes. Réessayez plus tard.',
        portal_idempotency_conflict: 'Cette référence a déjà été utilisée. Actualisez le suivi avant de recommencer.',
      };
      const code = Object.keys(errors).find(key => error.message.includes(key));
      return { error: code ? errors[code] : 'Association non confirmée. Vérifiez vos cartes avant de réessayer avec la même référence.' };
    }
  } catch { return { error: 'Association non confirmée. Vérifiez vos cartes avant de réessayer avec la même référence.' }; }
  revalidatePath('/espace-client/compte', 'layout');
  return { success: 'Votre référence de carte est associée. Aucun paiement ni contrôle auprès de l’émetteur n’a été effectué.' };
}

/** Synthetic cards only; the dedicated RPC refuses real network card numbers. */
export async function associateFictionalCard(_state: CardActionState, form: FormData): Promise<CardActionState> {
  await requireClient();
  if (process.env.CLIENT_PORTAL_ENABLED !== 'true') return { error: 'Le portail de gestion n’est pas raccordé.' };
  const input = validateFictionalCard(form);
  if (!input) return { error: 'Utilisez un numéro de simulation de 16 chiffres commençant par 0000, un CVV de simulation de trois chiffres et confirmez les données de simulation.' };
  try {
    const client = await createClientAuthClient();
    if (!client) return { error: 'Service indisponible.' };
    const capability = await client.rpc('client_portal_capabilities');
    if (capability.error || capability.data?.schema_version !== 9 || capability.data?.self_fictional_cards !== true) return { error: 'L’ajout de cartes de simulation nécessite la migration CLIENT 012. Aucune carte n’a été enregistrée.' };
    const { error } = await client.rpc('client_fictional_card_associate', { p_data: input.data, p_request_id: input.requestId });
    if (error) {
      const errors: Record<string, string> = {
        portal_mfa_required: 'Validez votre second facteur dans Sécurité avant de continuer.',
        portal_blocked: 'Votre profil est restreint. Contactez l’assistance avant d’associer une carte.',
        portal_kyc_required: 'Le contrôle de votre identité est requis pour cette demande.',
        portal_card_expiry: 'Cette carte est expirée ou sa date d’expiration est invalide.',
        portal_card_duplicate: 'Cette référence de carte est déjà associée à votre espace.',
        portal_card_limit: 'La limite de dix références de carte est atteinte. Contactez l’assistance.',
        portal_rate_limit: 'Trop de demandes récentes. Réessayez plus tard.',
        portal_idempotency_conflict: 'Cette référence a déjà été utilisée. Actualisez le suivi avant de recommencer.',
      };
      const code = Object.keys(errors).find(key => error.message.includes(key));
      return { error: code ? errors[code] : 'Association non confirmée. Vérifiez vos cartes avant de réessayer avec la même référence.' };
    }
  } catch { return { error: 'Association non confirmée. Vérifiez vos cartes avant de réessayer avec la même référence.' }; }
  revalidatePath('/espace-client/compte', 'layout');
  revalidatePath('/admin', 'layout');
  return { success: 'Carte de simulation ajoutée à votre espace et visible par l’administration. Aucun paiement possible.' };
}
