import { UUID } from '@/lib/group-finance/model';
export const CARD_REVEAL_MS = 60_000;
export const CARD_CURRENCIES = ['EUR', 'CHF', 'USD', 'CAD', 'GBP'] as const;
const FIELDS = ['issuer', 'last4', 'expiry_month', 'expiry_year', 'currency'] as const;
export function cardRevealSeconds(deadline: number, now: number) { return Math.max(0, Math.ceil((deadline - now) / 1000)); }
/** Whitelist only masked metadata. Never accept a PAN, secret, user ID or privileged status. */
export function validateClientCard(form: FormData, now = new Date()): { requestId: string; data: Record<typeof FIELDS[number], string> } | null {
  for (const key of form.keys()) if (key !== 'request_id' && !FIELDS.includes(key as typeof FIELDS[number]) && !key.startsWith('$ACTION_')) return null;
  for (const key of ['request_id', ...FIELDS]) if (form.getAll(key).length !== 1 || typeof form.get(key) !== 'string') return null;
  const requestId = String(form.get('request_id') || '');
  const data = Object.fromEntries(FIELDS.map(key => [key, String(form.get(key) || '').trim()])) as Record<typeof FIELDS[number], string>;
  if (!UUID.test(requestId) || data.issuer.length < 2 || data.issuer.length > 100 || /[\x00-\x1f\x7f]|(?:\d[ -]*){6,}/.test(data.issuer)) return null;
  if (!/^\d{4}$/.test(data.last4) || !/^(0[1-9]|1[0-2])$/.test(data.expiry_month) || !/^20\d{2}$/.test(data.expiry_year) || !(CARD_CURRENCIES as readonly string[]).includes(data.currency)) return null;
  const month = Number(data.expiry_year) * 12 + Number(data.expiry_month);
  if (month < now.getUTCFullYear() * 12 + now.getUTCMonth() + 1 || Number(data.expiry_year) > now.getUTCFullYear() + 20) return null;
  return { requestId, data };
}
