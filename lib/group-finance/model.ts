export const CURRENCIES = ['EUR', 'USD', 'GBP', 'CHF'] as const;
export const GROUP_ACTIONS = ['client_create','client_update','client_status','client_kyc','account_create','account_status','operation_request','operation_reverse','operation_approve','operation_reject','notice_draft','member_set'] as const;
export type GroupAction = typeof GROUP_ACTIONS[number];
export type GroupRole = 'owner' | 'operator' | 'reviewer' | 'auditor';
export interface GroupSpace { id: string; label: string; mode: 'sandbox' | 'internal'; role?: GroupRole; }
export interface GroupClient { id: string; kind: string; name: string; email: string; status: string; kyc: string; created_at: string; }
export interface GroupAccount { id: string; client_id: string; client_name: string; number: string; kind: string; currency: string; region: string; status: string; balance_minor: string; }
export interface GroupOperation { id: string; kind: string; source_id: string | null; destination_id: string | null; amount_minor_text: string; currency: string; reference: string; status: string; created_by: string; reviewed_by: string | null; reversal_of?: string | null; created_at: string; }
export interface GroupAudit { id: string; actor_id: string; action: string; entity_id: string; reason: string; created_at: string; }
export interface GroupSnapshot {
  workspace: GroupSpace; role: GroupRole;
  metrics: { clients: number; active_accounts: number; restricted_accounts: number; posted_operations: number; pending_operations: number; };
  clients: GroupClient[]; accounts: GroupAccount[]; operations: GroupOperation[];
  balances: { currency: string; amount_minor: string }[];
  monthly: { month: string; currency: string; kind: string; amount_minor: string }[];
  audit: GroupAudit[]; members: { user_id: string; role: GroupRole; active: boolean }[];
  notices: { id: string; title: string; body: string; created_at: string }[];
}
export interface GroupPageData { spaces: GroupSpace[]; selected?: GroupSpace; snapshot?: GroupSnapshot; state: 'ready' | 'disabled' | 'unavailable' | 'no-membership' | 'forbidden' | 'mfa'; }
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** Parse decimal input into integer cents without floating-point arithmetic. */
export function parseMinor(value: string): string | null {
  if (!/^(?:0|[1-9][0-9]{0,10})(?:[.,][0-9]{1,2})?$/.test(value)) return null;
  const [whole, fraction = ''] = value.replace(',', '.').split('.');
  const minor = BigInt(whole) * BigInt(100) + BigInt(fraction.padEnd(2, '0'));
  return minor > BigInt(0) && minor <= BigInt(1_000_000_000_000) ? minor.toString() : null;
}
export function formatMinor(value: string, currency: string, locale = 'fr-FR'): string {
  if (!/^-?\d+$/.test(value)) return '—';
  const amount = BigInt(value); const absolute = amount < BigInt(0) ? -amount : amount;
  return `${amount < BigInt(0) ? '−' : ''}${new Intl.NumberFormat(locale).format(absolute / BigInt(100))}${new Intl.NumberFormat(locale).formatToParts(1.1).find(part => part.type === 'decimal')?.value || ','}${String(absolute % BigInt(100)).padStart(2, '0')} ${currency}`;
}
export function canOperate(role?: GroupRole) { return role === 'owner' || role === 'operator'; }
export function canReview(role?: GroupRole) { return role === 'owner' || role === 'reviewer'; }
export const STATUS_LABELS: Record<string, string> = { pending:'En attente',active:'Actif',suspended:'Suspendu',blocked:'Bloqué',archived:'Archivé',closed:'Fermé',verified:'Contrôlé manuellement',rejected:'Rejeté',posted:'Comptabilisé',person:'Personne',business:'Entreprise',current:'Courant interne',deposit:'Entrée consignée',withdrawal:'Sortie consignée',transfer:'Transfert interne',owner:'Propriétaire',operator:'Opérateur',reviewer:'Validateur',auditor:'Lecture seule' };
export const label = (value: string) => STATUS_LABELS[value] || value;

/** Neutralize spreadsheet formulas, including a formula preceded by whitespace. */
export function safeCsvCell(value: string): string {
  const safe = /^\s*[=+\-@]|^[\t\r\n]/.test(value) ? `'${value}` : value;
  return `"${safe.replaceAll('"','""')}"`;
}
