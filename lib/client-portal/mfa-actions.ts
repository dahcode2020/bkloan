'use server';
import { revalidatePath } from 'next/cache';
import { createClientAuthClient, requireClient } from '@/lib/client/auth';
export interface MfaState { error?: string; success?: string; factorId?: string; qr?: string; }
export async function enrollClientTotp(_state: MfaState): Promise<MfaState> {
  await requireClient();
  const client = await createClientAuthClient();
  if (!client) return { error:'Service d’identité indisponible.' };
  try {
    const { data: factors, error: listError } = await client.auth.mfa.listFactors();
    if (listError) return { error:'Impossible de consulter vos facteurs.' };
    const verified = factors.totp.find(factor => factor.status === 'verified');
    if (verified) return { factorId: verified.id, success:'Un facteur est déjà activé. Saisissez son code pour renforcer cette session.' };
    // Remove only this user's unfinished TOTP enrollments before retrying.
    for (const factor of factors.totp.filter(factor => factor.status !== 'verified')) await client.auth.mfa.unenroll({ factorId: factor.id });
    const { data, error } = await client.auth.mfa.enroll({ factorType:'totp', friendlyName:'Espace client HelvetiaFlow' });
    if (error || !data) return { error:'Activation impossible. Vérifiez les paramètres MFA de votre fournisseur.' };
    return { factorId:data.id, qr:data.totp.qr_code };
  } catch { return { error:'Le service d’identité est momentanément indisponible.' }; }
}
export async function verifyClientTotp(_state: MfaState, form: FormData): Promise<MfaState> {
  await requireClient();
  const factorId = String(form.get('factor_id') || ''); const code = String(form.get('code') || '');
  if (!/^[0-9]{6}$/.test(code) || factorId.length > 100) return { error:'Indiquez le code à six chiffres de votre application.' };
  const client = await createClientAuthClient();
  if (!client) return { error:'Service indisponible.' };
  try {
    const { data: factors, error: listError } = await client.auth.mfa.listFactors();
    if (listError || !factors.totp.some(factor => factor.id === factorId)) return { error:'Facteur non reconnu pour ce compte.' };
    const { data, error } = await client.auth.mfa.challenge({ factorId });
    if (error || !data) return { error:'Impossible de créer la vérification.' };
    const { error: failed } = await client.auth.mfa.verify({ factorId, challengeId:data.id, code });
    if (failed) return { error:'Code invalide ou expiré. Réessayez avec le code suivant.' };
  } catch { return { error:'Service indisponible. Réessayez plus tard.' }; }
  revalidatePath('/espace-client','layout');
  return { success:'Second facteur vérifié pour cette session.' };
}
