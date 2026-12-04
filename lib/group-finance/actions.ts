'use server';
import { revalidatePath } from 'next/cache';
import { createAdminAuthClient, requireAdmin } from '@/lib/admin/auth';
import { validateGroupCommand } from './validation';
export interface GroupActionState { error?: string; success?: string; }
const errors: Record<string,string> = {
  group_access_denied:'Votre rôle ne permet pas cette action.',
  group_mfa_required:'Validez votre second facteur dans Sécurité avant de continuer.',
  group_second_person_required:'La validation exige une autre personne que celle ayant saisi l’opération.',
  group_insufficient_balance:'Solde interne insuffisant. Aucune écriture n’a été ajoutée.',
  group_account_not_ready:'Compte, devise ou profil non compatible : vérifiez les statuts et le contrôle d’identité.',
  group_client_not_ready:'Activez le membre et, en espace interne, contrôlez son identité avant de créer le compte.',
  group_kyc_required:'Un contrôle d’identité manuel est requis avant activation dans cet espace interne.',
  group_account_not_empty:'La clôture exige un solde nul et aucune opération en attente.',
  group_close_accounts_first:'Clôturez d’abord tous les comptes du membre avant archivage.',
  group_reversal_not_allowed:'Une contre-écriture nécessite une opération comptabilisée d’origine, non déjà contre-passée.',
  group_operation_not_pending:'Cette opération n’est plus en attente. Actualisez le journal.',
  group_idempotency_conflict:'Cette référence de saisie a déjà été utilisée pour une autre action. Actualisez et vérifiez le journal avant de recommencer.',
  group_member_not_eligible:'Compte collaborateur non éligible : il doit exister et être confirmé dans le service d’identité administrateur. Votre propre rôle ne se modifie pas ici.',
  group_owner_protected:'Le rôle propriétaire se gère uniquement par la procédure sécurisée de provisionnement.',
};
export async function mutateGroupFinance(_previous: GroupActionState, form: FormData): Promise<GroupActionState> {
  await requireAdmin();
  if (process.env.GROUP_FINANCE_ENABLED !== 'true') return { error:'Le registre privé n’est pas activé.' };
  const command = validateGroupCommand(form);
  if (!command) return { error:'Saisie invalide. Vérifiez les champs, le motif et le montant (deux décimales maximum).' };
  const client = await createAdminAuthClient();
  if (!client) return { error:'Service indisponible. Aucune confirmation d’enregistrement.' };
  try {
    // RPC verifies membership, live MFA, permissions, account states and all ledger
    // invariants itself. Browser-hidden fields and this Server Action are not trust boundaries.
    const { error } = await client.rpc('group_mutate', { p_workspace: command.workspace, p_action: command.action, p_data: command.data, p_request_id: command.requestId });
    if (error) {
      const known = Object.keys(errors).find(code => error.message?.includes(code));
      return { error: known ? errors[known] : 'Action refusée ou service indisponible. Vérifiez les données et le journal avant de réessayer.' };
    }
  } catch { return { error:'Réponse du service indisponible. Vérifiez le journal avant de réessayer ; la même référence de saisie ne sera pas exécutée deux fois.' }; }
  revalidatePath('/admin', 'layout');
  return { success: command.action === 'notice_draft' ? 'Brouillon enregistré. Aucun message n’a été envoyé.' : 'Action enregistrée dans cet espace et inscrite au journal d’audit. Aucun ordre n’a été envoyé à une banque.' };
}
