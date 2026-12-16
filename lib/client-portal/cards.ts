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

export const CARD_APPEARANCES = ['charcoal', 'navy', 'forest', 'plum'] as const;
export type CardAppearance = typeof CARD_APPEARANCES[number];
/** A synthetic identifier, deliberately outside real bank-card IIN ranges. */
export function isFictionalCard(card: { fictional_number?: string | null; fictional_cvv?: string | null; last4: string }) {
  return typeof card.fictional_number === 'string' && /^0000[0-9]{12}$/.test(card.fictional_number) && card.fictional_number.slice(-4) === card.last4 && typeof card.fictional_cvv === 'string' && /^[0-9]{3}$/.test(card.fictional_cvv);
}
export function validateFictionalCard(form: FormData, now = new Date()) {
  const fields = ['request_id', 'issuer', 'fictional_number', 'fictional_cvv', 'expiry_month', 'expiry_year', 'currency', 'appearance', 'fictional_confirmation'];
  for (const key of form.keys()) if (!fields.includes(key) && !key.startsWith('$ACTION_')) return null;
  for (const key of fields) if (form.getAll(key).length !== 1 || typeof form.get(key) !== 'string') return null;
  const number = String(form.get('fictional_number')).replace(/[ -]/g, '');
  const cvv = String(form.get('fictional_cvv')).trim();
  const appearance = String(form.get('appearance'));
  if (form.get('fictional_confirmation') !== 'on' || !isFictionalCard({ fictional_number: number, fictional_cvv: cvv, last4: number.slice(-4) }) || !(CARD_APPEARANCES as readonly string[]).includes(appearance)) return null;
  const masked = new FormData();
  for (const key of ['request_id', 'issuer', 'expiry_month', 'expiry_year', 'currency']) masked.set(key, String(form.get(key)));
  masked.set('last4', number.slice(-4));
  const validated = validateClientCard(masked, now);
  return validated ? { requestId: validated.requestId, data: { ...validated.data, fictional_number: number, fictional_cvv: cvv, appearance } } : null;
}
