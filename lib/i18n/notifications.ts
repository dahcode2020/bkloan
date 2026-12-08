import { translator, type Locale } from './core';
import type { PortalNotice } from '@/lib/client-portal/model';
/** SQL-generated notifications only. Never translate private messages or arbitrary notice content. */
const SYSTEM_TITLES: Record<string, readonly string[]> = {
  'Votre profil interne est créé': ['welcome'],
  'Coordonnées de profil mises à jour': ['profile_changed'],
  'Contrôle manuel d’identité mis à jour': ['kyc_status'],
  'Dossier en attente de validation KYC': ['kyc_status'],
  'Transmission KYC non confirmée': ['kyc_status'],
  'État de votre profil modifié': ['account_status'],
  'État de votre compte modifié': ['account_status'],
  'Compte interne bloqué': ['account_status'],
  'Dépôt en attente de décision': ['deposit_requested'],
  'Mouvement consigné au registre': ['deposit_approved', 'withdrawal_posted', 'transfer_posted', 'operation_reversed', 'external_credit'],
  'Mouvement interne comptabilisé': ['deposit_approved', 'withdrawal_posted', 'transfer_posted', 'operation_reversed', 'external_credit'],
  'Demande privée enregistrée': ['credit_requested', 'request_submitted'],
  'Mise à jour de votre demande': ['request_processed', 'request_rejected', 'request_cancelled', 'deposit_rejected', 'credit_decision'],
  'Notice de frais proposés': ['fee_notice'],
  'Nouvelle notice privée': ['notice_published'],
  'Réponse de votre équipe': ['message_received'],
  'Suivi administratif du retrait': ['message_received'],
  'Fiche carte interne mise à jour': ['card_assigned', 'card_updated'],
  'Document accepté par le service email': ['document_accepted'],
  'Transmission du document non confirmée': ['document_failed'],
};
export function notificationCopy(locale: Locale, notice: Pick<PortalNotice, 'title' | 'body' | 'event'>) {
  if (!notice.event || !Object.hasOwn(SYSTEM_TITLES, notice.title) || !SYSTEM_TITLES[notice.title].includes(notice.event)) return { title: notice.title, body: notice.body };
  const tr = translator(locale);
  return { title: tr(notice.title), body: tr(notice.body) };
}
